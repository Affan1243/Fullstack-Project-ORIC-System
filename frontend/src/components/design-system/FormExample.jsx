import { useState } from 'react';
import { Button, Card, Checkbox, Input, Select, Textarea, useToast } from '../ui';
import styles from './design-system.module.css';

export function FormExample() {
  const toast = useToast();
  const [values, setValues] = useState({ title: '', department: 'environment', abstract: '', submitted: false });
  const [checked, setChecked] = useState(false);
  const set = (event) => {
    const { name, value, checked: selected, type } = event.target;
    setValues((previous) => ({ ...previous, [name]: type === 'checkbox' ? selected : value }));
  };
  return (
    <Card>
      <h3>Proposal details</h3>
      <form className={styles.demoForm} noValidate onSubmit={(event) => {
        event.preventDefault();
        setChecked(true);
        if (values.title.trim()) toast('Example form validated.');
        else event.currentTarget.elements.title.focus();
      }}>
        <Input name="title" label="Proposal title" value={values.title} onChange={set} required
          placeholder="Coastal flood warning coverage" error={checked && !values.title.trim() ? 'Enter a proposal title.' : undefined} />
        <Select name="department" label="Department" value={values.department} onChange={set}>
          <option value="environment">Environmental Science</option>
          <option value="health">Public Health</option>
        </Select>
        <Textarea name="abstract" label="Abstract" value={values.abstract} onChange={set} helper="Summarize the research question and approach." />
        <Checkbox name="submitted" label="I verified the proposal details" checked={values.submitted} onChange={set} />
        <Button type="submit">Validate form</Button>
      </form>
    </Card>
  );
}
