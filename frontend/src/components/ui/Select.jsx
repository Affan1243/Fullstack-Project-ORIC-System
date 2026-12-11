import { ChevronDown } from 'lucide-react';
import { Field } from './Field';

export function Select(props) {
  return <Field element="select" trailing={<ChevronDown size={16} aria-hidden="true" />} {...props} />;
}
