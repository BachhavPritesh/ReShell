import { SegmentedControl } from '@/components/common/SegmentedControl';
import { CONDITION_OPTIONS } from '@/constants/config';
import type { Condition } from '@/types';

type ConditionSelectorProps = {
  value: string;
  onChange: (condition: Condition) => void;
};

const CONDITION_SEGMENTS: readonly { label: string; value: Condition }[] =
  CONDITION_OPTIONS.map((condition) => ({
    label: condition,
    value: condition,
  }));

function isCondition(value: string): value is Condition {
  return CONDITION_OPTIONS.some((option) => option === value);
}

export function ConditionSelector({ value, onChange }: ConditionSelectorProps) {
  return (
    <SegmentedControl<Condition | ''>
      options={CONDITION_SEGMENTS}
      value={isCondition(value) ? value : ''}
      onChange={(next) => {
        if (next !== '') onChange(next);
      }}
    />
  );
}
