import type {
  MarketCategory,
  MarketFilters,
  MarketGender,
  MarketRole,
  MarketSort,
  MarketWrestler,
} from "../../types/market/market.types";

// Labels and helpers shared by the market screen, its cards and the filter dialog

export interface MarketOption<T extends string> {
  value: T;
  label: string;
}

export type MarketFilterChoice = Pick<
  MarketFilters,
  "gender" | "role" | "category" | "primaryClass"
>;

export const genderOptions: MarketOption<MarketGender>[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
];

export const roleOptions: MarketOption<MarketRole>[] = [
  { value: "face", label: "Face" },
  { value: "heel", label: "Heel" },
];

export const categoryOptions: MarketOption<MarketCategory>[] = [
  { value: "active", label: "Active" },
  { value: "legend", label: "Legend" },
  { value: "local", label: "Local" },
];

export const sortOptions: MarketOption<MarketSort>[] = [
  { value: "name_asc", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
  { value: "in_ring_skill_desc", label: "Ring level" },
  { value: "mic_skill_desc", label: "Mic skill" },
];

export const emptyMarketFilters: MarketFilterChoice = {
  gender: "all",
  role: "all",
  category: "all",
  primaryClass: "all",
};

export function marketProfilePath(
  careerPath: string,
  wrestler: MarketWrestler,
) {
  return wrestler.career_wrestler_id
    ? `${careerPath}/market/wrestlers/${wrestler.career_wrestler_id}`
    : wrestler.catalog_wrestler_id
      ? `${careerPath}/market/catalog/${wrestler.catalog_wrestler_id}`
      : null;
}

// Labels for the removable pills of the applied filters
export const filterLabels: Record<keyof MarketFilterChoice, string> = {
  gender: "Gender",
  role: "Role",
  category: "Category",
  primaryClass: "Class",
};

export function filterOptionLabel(key: keyof MarketFilterChoice, value: string) {
  const options: MarketOption<string>[] =
    key === "gender"
      ? genderOptions
      : key === "role"
        ? roleOptions
        : key === "category"
          ? categoryOptions
          : [];
  return options.find((option) => option.value === value)?.label ?? value;
}
