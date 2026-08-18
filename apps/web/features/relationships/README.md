# Relationships

Feature slice for TV-899 / RA-01. The container wires the authenticated UserRelation API to the view; the view exposes received, sent, active and history states.

- Requests are created from a selected user, never from a manually entered relation GUID.
- Only received pending requests expose accept/reject actions.
- Active relations explicitly show `Sin contratos ni accesos` until RA-02 grants access.
- MSW keeps a normalized pair and rejects duplicate pending/active requests with the backend conflict shape.