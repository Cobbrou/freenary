import type { CategoryAppearance } from "@freenary/api/lib/categories";
import type {
  CategoryColor,
  CategoryIconName,
  CategoryPaletteSlot,
} from "@freenary/api/lib/taxonomy";
import { cn } from "@freenary/ui/lib/utils";
import {
  ArrowLeftRightIcon,
  BanknoteIcon,
  BriefcaseIcon,
  CarIcon,
  ChartLineUpIcon,
  ChartPieIcon,
  ClapperboardIcon,
  CoinsIcon,
  CurrencyBitcoinIcon,
  FirstAidIcon,
  GraduationCapIcon,
  HomeIcon,
  KeyIcon,
  LandmarkIcon,
  MoreHorizontalIcon,
  PiggyBankIcon,
  PlaneIcon,
  ReceiptIcon,
  RepeatIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  SproutIcon,
  StoreIcon,
  Undo2Icon,
  UsersIcon,
  UtensilsIcon,
  ZapIcon,
} from "kubai-icons-react/line";
import type { KubaiIconComponent } from "kubai-icons-react/line";

const ICON_BY_NAME = {
  AirplaneIcon: PlaneIcon,
  ArrowsLeftRightIcon: ArrowLeftRightIcon,
  BankIcon: LandmarkIcon,
  BitcoinIcon: CurrencyBitcoinIcon,
  BriefcaseIcon,
  CarIcon,
  CashIcon: BanknoteIcon,
  ChartPieIcon,
  CoinsIcon,
  DotsThreeIcon: MoreHorizontalIcon,
  FilmSlateIcon: ClapperboardIcon,
  FirstAidIcon,
  ForkKnifeIcon: UtensilsIcon,
  GraduationCapIcon,
  HouseIcon: HomeIcon,
  KeyIcon,
  LightningIcon: ZapIcon,
  PiggyBankIcon,
  PlantIcon: SproutIcon,
  ReceiptIcon,
  RefundIcon: Undo2Icon,
  RepeatIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  StorefrontIcon: StoreIcon,
  TrendUpIcon: ChartLineUpIcon,
  UsersIcon,
} satisfies Record<CategoryIconName, KubaiIconComponent>;

export const SWATCH_BY_COLOR = {
  blue: "bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400",
  green: "bg-green-100 text-green-600 dark:bg-green-950 dark:text-green-400",
  grey: "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400",
  orange:
    "bg-orange-100 text-orange-600 dark:bg-orange-950 dark:text-orange-400",
  pink: "bg-pink-100 text-pink-600 dark:bg-pink-950 dark:text-pink-400",
  purple:
    "bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-400",
  red: "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400",
} satisfies Record<CategoryColor, string>;

const SWATCH_BY_SLOT = {
  blue: "bg-category-blue/12 text-category-blue dark:bg-category-blue/15",
  "blue-alt":
    "bg-category-blue-alt/12 text-category-blue-alt dark:bg-category-blue-alt/15",
  brown: "bg-category-brown/12 text-category-brown dark:bg-category-brown/15",
  "brown-alt":
    "bg-category-brown-alt/12 text-category-brown-alt dark:bg-category-brown-alt/15",
  green: "bg-category-green/12 text-category-green dark:bg-category-green/15",
  "green-alt":
    "bg-category-green-alt/12 text-category-green-alt dark:bg-category-green-alt/15",
  grey: "bg-category-grey/12 text-category-grey dark:bg-category-grey/15",
  orange:
    "bg-category-orange/12 text-category-orange dark:bg-category-orange/15",
  "orange-alt":
    "bg-category-orange-alt/12 text-category-orange-alt dark:bg-category-orange-alt/15",
  pink: "bg-category-pink/12 text-category-pink dark:bg-category-pink/15",
  "pink-alt":
    "bg-category-pink-alt/12 text-category-pink-alt dark:bg-category-pink-alt/15",
  purple:
    "bg-category-purple/12 text-category-purple dark:bg-category-purple/15",
  "purple-alt":
    "bg-category-purple-alt/12 text-category-purple-alt dark:bg-category-purple-alt/15",
  teal: "bg-category-teal/12 text-category-teal dark:bg-category-teal/15",
  "teal-alt":
    "bg-category-teal-alt/12 text-category-teal-alt dark:bg-category-teal-alt/15",
  yellow:
    "bg-category-yellow/12 text-category-yellow dark:bg-category-yellow/15",
  "yellow-alt":
    "bg-category-yellow-alt/12 text-category-yellow-alt dark:bg-category-yellow-alt/15",
} satisfies Record<CategoryPaletteSlot, string>;

export const CategoryIcon = ({
  className,
  color,
  icon,
  slot,
}: CategoryAppearance & { className?: string }) => {
  const IconComponent = ICON_BY_NAME[icon] ?? ICON_BY_NAME.DotsThreeIcon;

  const bg = slot
    ? SWATCH_BY_SLOT[slot]
    : (SWATCH_BY_COLOR[color] ?? SWATCH_BY_COLOR.grey);

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full",
        className,
        bg
      )}
    >
      <IconComponent variant="fill" />
    </div>
  );
};
