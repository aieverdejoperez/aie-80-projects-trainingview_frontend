'use client';

import { SikuChatInterface } from '@/features/siku/components/siku-chat-interface';

interface SessionDetailSikuTabProps {
  sportName?: string;
  sportColor?: string;
  onSaveToLibrary?: (block: any) => void;
}

export function SessionDetailSikuTab({
  sportName,
  sportColor,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onSaveToLibrary,
}: SessionDetailSikuTabProps) {
  return (
    <div className="flex h-full w-full flex-col min-h-[600px] p-4">
      <SikuChatInterface 
        mode="inline" 
        context={{ 
          surface: 'session_generator', 
          sportName, 
          sportColor 
        }} 
      />
    </div>
  );
}
