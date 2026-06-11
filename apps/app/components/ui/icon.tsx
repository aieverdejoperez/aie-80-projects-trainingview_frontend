// Icon library — wrapper sobre lucide-react manteniendo API <Icon name="..." size={...} />.
// Mapeo de nombres internos a componentes Lucide (1900+ iconos profesionales y consistentes).

import { cn } from '@/lib/utils/cn';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  BedDouble,
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  Calendar,
  CalendarRange,
  Check,
  ChevronRight,
  CircleHelp,
  Clipboard,
  Cog,
  CreditCard,
  Download,
  Dumbbell,
  FileSignature,
  FileText,
  Filter,
  FlaskConical,
  Gamepad2,
  Globe,
  GraduationCap,
  Heart,
  Home,
  LayoutDashboard,
  Leaf,
  Library,
  LineChart,
  Link2,
  LogOut,
  type LucideProps,
  Mail,
  Megaphone,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Mountain,
  Network,
  Palette,
  Plug,
  Plus,
  Quote,
  Radio,
  Receipt,
  Route as RouteIcon,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Square,
  Star,
  Store,
  Ticket,
  TrendingUp,
  Trophy,
  User,
  UserCog,
  UserRound,
  Users,
  UsersRound,
  Watch,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { type SVGAttributes, forwardRef } from 'react';

const ICON_MAP = {
  // App nav
  home: Home,
  users: Users,
  mail: Mail,
  message: MessageCircle,
  calendar: Calendar,
  session: Dumbbell,
  seasons: CalendarRange,
  coach: UserCog,
  team: UsersRound,
  perf: TrendingUp,
  library: Library,
  monitor: Activity,
  outdoor: Mountain,
  indoor: BedDouble,
  test: FlaskConical,
  device: Watch,
  stream: Radio,
  group: UsersRound,
  trophy: Trophy,
  route: RouteIcon,
  event: Megaphone,
  game: Gamepad2,
  bag: ShoppingBag,
  dashboard: LayoutDashboard,
  client: UserRound,
  service: Wrench,
  bill: Receipt,
  report: FileText,
  marketing: Zap,
  link: Link2,
  network: Network,
  proposal: Clipboard,
  contract: FileSignature,
  pay: CreditCard,
  review: Star,
  cog: Cog,
  store: Store,
  ticket: Ticket,
  briefcase: Briefcase,
  grad: GraduationCap,
  help: CircleHelp,
  // Settings + meta
  profile: User,
  privacy: Shield,
  shield: Shield,
  bell: Bell,
  plug: Plug,
  star: Star,
  sliders: SlidersHorizontal,
  // System / utility
  search: Search,
  globe: Globe,
  chevron: ChevronRight,
  'chevron-right': ChevronRight,
  check: Check,
  zap: Zap,
  quote: Quote,
  leaf: Leaf,
  plus: Plus,
  palette: Palette,
  filter: Filter,
  download: Download,
  mic: Mic,
  logout: LogOut,
  switch: ArrowLeftRight,
  square: Square,
  chart: BarChart3,
  mountain: Mountain,
  x: X,
  more: MoreHorizontal,
  heart: Heart,
  trending: TrendingUp,
  bookopen: BookOpen,
  bot: Bot,
  settings: Settings,
  line: LineChart,
} as const;

export type IconName = keyof typeof ICON_MAP;

interface IconProps extends Omit<SVGAttributes<SVGSVGElement>, 'name'> {
  name: IconName | string;
  size?: number;
}

export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon(
  { name, size = 16, className, strokeWidth, ...props },
  ref,
) {
  const LucideCmp = (ICON_MAP as Record<string, React.ComponentType<LucideProps>>)[name] ?? Square;
  return (
    <LucideCmp
      ref={ref}
      size={size}
      strokeWidth={strokeWidth ?? 1.75}
      className={cn('ic shrink-0', className)}
      aria-hidden="true"
      {...(props as LucideProps)}
    />
  );
});
