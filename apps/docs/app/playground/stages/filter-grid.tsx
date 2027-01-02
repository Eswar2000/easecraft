"use client";

import { FilterGrid } from "easecraft";

import {
  getFilterDetour,
  getGridStyle,
  monthFilters,
  months,
  type Month,
} from "../definitions/filter-grid";
import { useDetour, type StageProps } from "./stage";

const getMonth = ({ name }: Month) => name;
const countMonths = (count: number) => (count === 1 ? "1 month" : `${count.toString()} months`);

export function FilterGridStage({ change, motion, settings, take }: StageProps<"filter-grid">) {
  // Long enough for the last one to have left and the rest to have closed up.
  const stay = motion.maxDelay + motion.exitDuration + motion.duration + 600;
  const [away, end] = useDetour(take, stay);

  return (
    <FilterGrid
      {...motion}
      className="bench-grid"
      controlsClassName="doc-segmented"
      controlsLabel="Filter months by length"
      emptyClassName="bench-line"
      filters={monthFilters}
      getKey={getMonth}
      gridClassName="bench-grid-cells"
      gridStyle={getGridStyle(settings.columns, settings.gap)}
      items={months}
      resultClassName="bench-grid-count"
      resultLabel={countMonths}
      value={away ? getFilterDetour(settings.filter) : settings.filter}
      onValueChange={(filter) => {
        end();
        change({ filter });
      }}
    >
      {({ days, name }) => (
        <>
          <span>{name}</span>
          <small>{days}</small>
        </>
      )}
    </FilterGrid>
  );
}
