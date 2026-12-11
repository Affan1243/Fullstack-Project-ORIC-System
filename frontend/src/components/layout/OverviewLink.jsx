import { Link } from 'react-router-dom';
import { Button } from '../ui';

export function OverviewLink() {
  return <Button as={Link} to="/dashboard" variant="secondary">Back to overview</Button>;
}
