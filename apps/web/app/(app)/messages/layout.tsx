import { MessagingContainer } from '@/features/messaging';

export default function MessagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MessagingContainer />
      {children}
    </>
  );
}
