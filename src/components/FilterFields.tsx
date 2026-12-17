import type { Restaurant } from "../types";
import { countWith, type SearchParams } from "../lib/search";
import { changeFilter, filterOptions, optionLabel } from "../lib/filters";

interface Props {
  restaurants: Restaurant[];
  params: SearchParams;
  onChange: (params: SearchParams) => void;
  savedIds?: string[];
}

export default function FilterFields({ restaurants, params, onChange, savedIds }: Props) {
  const { selects, counts, toggles } = filterOptions(restaurants, params.region);
  const home = !savedIds;
  if (home) toggles.unshift({key:"privateRoom", label:"完全個室", value:"完全個室"});
  return (
    <div className="filter-fields" id="search-filters">
      {selects.map(({key, label, values}) => home && key === "privateRoom" ? null : (
        <label key={key}>
          {label}
          <select value={params[key] || ""}
            onChange={e => onChange(changeFilter(params, key, e.target.value))}>
            {!(key === "meal" && params.budget) && <option value="">指定なし</option>}
            {values.map(value => {
              const count = home ? (key === "area" ? counts.get(value) : undefined)
                : countWith(restaurants, changeFilter(params, key, value), key, value, savedIds);
              return (
                <option key={value} value={value}>
                  {optionLabel(key, value)}{count != null && `（${count}店）`}
                </option>
              );
            })}
          </select>
        </label>
      ))}
      {toggles.map(({key, label, value}) => (
        <button key={key} type="button" aria-pressed={params[key] === value}
          className={`saved-filter ${params[key] === value ? "active" : ""}`}
          onClick={() => onChange(changeFilter(params, key, params[key] === value ? "" : value))}>
          {label}
        </button>
      ))}
    </div>
  );
}
