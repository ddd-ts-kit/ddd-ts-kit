---
type: regex
pattern: '\b(PostgreSQL|MySQL|MongoDB|database|framework|Express|NestJS|ORM|RBAC|ReBAC|ABAC|aggregate|bounded context|microservice|Kafka|RabbitMQ)\b'
flags: i
match: not_contains
target: last_message
---
