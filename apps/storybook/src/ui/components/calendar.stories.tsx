import { Calendar } from "@freenary/ui/components/calendar";
import { useState } from "react";
import type { DateRange } from "react-day-picker";

import preview from "#.storybook/preview";

const march = (day: number) => new Date(2026, 2, day);

const SingleCalendar = ({ numberOfMonths }: { numberOfMonths?: 1 | 2 }) => {
  const [day, setDay] = useState<Date | undefined>(march(14));

  return (
    <Calendar
      booked={[march(1), march(5), march(28)]}
      defaultMonth={march(1)}
      disabled={{ after: march(20) }}
      numberOfMonths={numberOfMonths}
      onSelect={setDay}
      selected={day}
    />
  );
};

const RangeCalendar = () => {
  const [range, setRange] = useState<DateRange | undefined>({
    from: march(3),
    to: march(9),
  });

  return (
    <Calendar
      defaultMonth={march(1)}
      mode="range"
      numberOfMonths={2}
      onSelect={setRange}
      selected={range}
    />
  );
};

const meta = preview.meta({
  component: SingleCalendar,
  title: "Organisms/Calendar",
});

export const Single = meta.story({});

export const TwoMonths = meta.story({ args: { numberOfMonths: 2 } });

export const Range = meta.story({ render: () => <RangeCalendar /> });
