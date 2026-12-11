import { CircleAlert, RotateCcw } from 'lucide-react';
import { getErrorMessage } from '../../utils/errors.js';
import Button from './Button.jsx';
import EmptyState from './EmptyState.jsx';

export default function ErrorState({ title = 'Something went wrong', error, onRetry, className = '' }) {
  return (
    <EmptyState
      icon={CircleAlert}
      title={title}
      description={getErrorMessage(error)}
      className={className}
      action={
        onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            <RotateCcw aria-hidden="true" className="size-4" />
            Try again
          </Button>
        )
      }
    />
  );
}
