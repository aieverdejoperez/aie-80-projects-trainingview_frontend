// figma-frame: https://www.figma.com/design/YYxnM1ZL3VM9VXW3c0NPYj/TrainingView?node-id=17198-21601&m=dev

'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Icon, Text } from '@/shared/ui';
import Link from 'next/link';
import { withSeasonSlug } from '../lib/season-slug';

interface SeasonSelectorProps {
  currentSeasonName: string;
  seasons: { id: string; name: string; slug: string }[];
}

export function SeasonSelector({ currentSeasonName, seasons }: SeasonSelectorProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          eventId="planning.season.row_menu.open"
          variant="ghost"
          className="flex flex-row items-center gap-2 px-3 py-2 bg-muted/20 hover:bg-muted/40 transition-colors rounded-md outline-none"
        >
          <Text className="font-bold uppercase tracking-wider text-sm">{currentSeasonName}</Text>
          <Icon name="chevron-down" className="h-4 w-4 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2 flex flex-col gap-1" align="start">
        <div className="px-2 py-1.5">
          <Text className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Cambiar de temporada
          </Text>
        </div>

        <div className="flex flex-col">
          {seasons.map((s) => (
            <Link
              key={s.id}
              href={withSeasonSlug(ROUTES.app.season.bySeason.sessions(), s.slug)}
              className="flex items-center px-2 py-2 rounded-md hover:bg-muted transition-colors"
            >
              <Text className="text-sm font-medium">{s.name}</Text>
            </Link>
          ))}
        </div>

        <div className="h-[1px] w-full bg-border my-1" />

        <Button
          eventId="planning.season.create"
          variant="ghost"
          className="justify-start px-2 py-2 text-[color:var(--color-text-strong)] hover:text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] w-full font-bold"
          asChild
        >
          <Link href={ROUTES.app.season.seasons()}>
            <span className="mr-2 text-base font-bold">+</span>
            <Text className="text-sm font-bold text-[color:var(--color-text-strong)]">
              Nueva temporada
            </Text>
          </Link>
        </Button>
      </PopoverContent>
    </Popover>
  );
}
