export type RelationshipCandidate = {
  id: string;
  label: string;
};

// Mock-only adapter used when the user-relations module is not routed to the real API.
// In real mode, selectable users come from GET /users/search.
export const RELATIONSHIP_CANDIDATES: RelationshipCandidate[] = [
  { id: '00000000-0000-4000-8000-000000000002', label: 'Lucía Fernández' },
  { id: '00000000-0000-4000-8000-000000000003', label: 'Pablo García' },
  { id: '00000000-0000-4000-8000-000000000004', label: 'Sofía Torres' },
];
