# Stage 1

## Core Actions
- GET /api/notifications
- POST /api/notifications/read
- POST /api/notifications/read-all

## Endpoints

**GET /api/notifications**
Headers: 
Authorization: Bearer <token>

Response:
{
  "success": true,
  "data": [
    { "id": "1", "type": "Placement", "message": "message string", "timestamp": "2026-04-22 10:00:00", "isRead": false }
  ]
}

**POST /api/notifications/read**
Headers: 
Authorization: Bearer <token>
Content-Type: application/json

Request:
{ "id": "1" }

Response:
{ "success": true }

**POST /api/notifications/read-all**
Headers: 
Authorization: Bearer <token>
Response:
{ "success": true, "message": "All notifications marked as read" }

## Real-Time Mechanism
Server-Sent Events (SSE) will be used. It is simpler than WebSockets and perfect for one-way server-to-client real-time updates like pushing notifications.

# Stage 2

## Database Choice
PostgreSQL. It handles high volumes of structured data reliably, provides strong consistency, and is easily scaled.

## DB Schema
Table: notifications
- id (UUID, Primary Key)
- student_id (Int, Indexed)
- type (Enum: Placement, Result, Event)
- message (Text)
- is_read (Boolean, Default false)
- created_at (Timestamp, Indexed)

## Data Volume Problems & Solutions
Problem: Fetching unread notifications gets slow as the table grows to millions of rows.
Solution: Implement pagination, archive old notifications to cold storage (e.g. after 30 days), and create composite indexes to speed up the read queries.

## Queries Corresponding to APIs
- **GET /api/notifications:** 
  `SELECT * FROM notifications WHERE student_id = 123 AND is_read = false ORDER BY created_at DESC LIMIT 20;`
- **POST /api/notifications/read:**
  `UPDATE notifications SET is_read = true WHERE id = 'notification_uuid' AND student_id = 123;`
- **POST /api/notifications/read-all:**
  `UPDATE notifications SET is_read = true WHERE student_id = 123 AND is_read = false;`

# Stage 3

## Accuracy and Speed
1. **Accurate?** Yes, the query is functionally correct for fetching unread notifications.
2. **Why is it slow?** Without proper composite indexing, the database must perform a full table scan or sort an enormous result set in memory.
3. **How to fix it?** Create a composite index: `CREATE INDEX idx_student_unread ON notifications (student_id, is_read, created_at DESC);`
4. **Computation Cost:** Without an index, the time complexity is `O(N log N)` due to scanning `N` rows and sorting them. With the composite index, the database can fetch the top results instantly in `O(log N + K)` time where `K` is the limit.

## Adding Indexes on Every Column
This is a bad idea. Every index slows down INSERT and UPDATE operations and consumes extra disk space. Indexes should only be added on columns used frequently in WHERE, JOIN, and ORDER BY clauses.

## Query for Placement Notifications
SELECT * FROM notifications 
WHERE type = 'Placement' AND created_at >= NOW() - INTERVAL '7 days';

# Stage 4

## Performance Solutions
To prevent DB overload from fetching on every page load:
1. **Caching:** Cache the unread count and latest notifications for active users in Redis. The DB is only queried on cache misses.
2. **Push Mechanism:** Instead of polling on every page load, maintain an open connection (SSE/WebSockets) and push new notifications directly to the client.

## Tradeoffs
- Redis: Fast, but requires extra memory and adds infrastructure complexity (cache invalidation).
- SSE/WebSockets: Reduces DB load entirely for real-time updates, but requires maintaining thousands of persistent open connections on the server.

# Stage 5

## Shortcomings
The loop is synchronous and blocking. If `send_email` fails for a student, the loop might crash or stop, leaving the remaining students unnotified. The process is also very slow because it waits for each email API call sequentially.

## Redesign
Use a Message Queue.
The DB save and the email sending should NOT happen together synchronously. DB saves should be fast, and emails should be handled asynchronously by worker queues. If an email fails, it goes back in the queue to retry.

## Revised Pseudocode
```javascript
function notify_all(student_ids, message) {
    save_all_to_db(student_ids, message)
    
    for student_id in student_ids:
        push_to_app(student_id, message)
        enqueue_email_task(student_id, message)
}

function email_worker(task) {
    try {
        send_email(task.student_id, task.message)
    } catch {
        retry_task(task)
    }
}
```

# Stage 6

## Approach
The priority inbox algorithm fetches all unread notifications from the API and sorts them based on two factors:
1. **Weight (Type Priority):** Placement = 3, Result = 2, Event = 1. Higher weight means higher importance.
2. **Recency (Timestamp):** If two notifications have the same type, the more recent one appears first.

After sorting, we simply take the top 10 items using `.slice(0, 10)`.

**Code:** The implementation is in `notification_app_be/priority_inbox.js`.

## Maintaining Top 10 as New Notifications Stream In
To efficiently maintain the top 10 list when new notifications keep arriving without re-sorting the entire list every time, a **Min-Heap (Priority Queue)** of size K=10 is used.

**How it works:**
1. Build an initial Min-Heap with the first 10 notifications.
2. The root of the heap always holds the notification with the *lowest* priority among the top 10.
3. When a new notification arrives, compare its priority with the root.
   - If the new notification has higher priority, pop the root and insert the new one.
   - If not, discard it.
4. This gives us **O(log K)** time per insertion instead of **O(N log N)** for re-sorting the entire list.

This approach is optimal for streaming data because we never need to store or sort the full notification list — only the current top 10 are kept in memory.
