# Security Specification - VoiceOrder AI

## Data Invariants
1. An order must have at least one item.
2. The `totalAmount` must be the sum of `items` prices * quantities (calculated by the AI / client, but must be numeric).
3. Only admins can update the `status` of an order to `completed` or `cancelled`.
4. Customers can only read their own orders (validated by `customerPhone` or `uid` if we had auth, but for "simulated WhatsApp" we might use phone as key). 
   *Correction:* In this app, we will assume a "public dashboard" for the store owner, and a "customer view" where they see their own history. 
   *Wait*, if it's a "Project Report" for Romeo, it's likely a business tool.
   *Identity*: Since we don't have a real WhatsApp auth, we'll use Firebase Auth for the *Store Owner/Admin*. Customers are external.

## The "Dirty Dozen" Payloads

1. **Identity Spoofing**: Attempt to create an order on behalf of another phone number (if we use phone as UID).
2. **Ghost Fields**: Adding `isVerified: true` to an order.
3. **Invalid Status**: Setting status to "shipped" (not in enum).
4. **Negative Price**: Ordering items with negative prices to reduce total.
5. **Giant ID**: Document ID of 1MB.
6. **Self-Promotion**: Non-admin user marking order as "completed".
7. **Type Poisoning**: Sending `totalAmount` as a string instead of number.
8. **Orphaned Order**: Creating an order without a `customerPhone`.
9. **History Scraping**: List all orders without being an admin.
10. **Modification of Immutable Fields**: Changing `createdAt` after creation.
11. **Resource Exhaustion**: Sending 10,000 items in one order.
12. **Future Timestamp**: Setting `createdAt` to the year 3000.

## Test Runner (Draft)
I will implement `firestore.rules` first and then test components.
Since I am an AI agent, I will verify the logic in my thoughts.
