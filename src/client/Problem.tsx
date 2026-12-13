import { Mark } from "./Mark.tsx";

type Props = {
  message: string;
  onRetry?: () => void;
  retry?: string;
};

/** Something failed. */
export function Problem({ message, onRetry, retry = "Try again" }: Props) {
  return (
    <div className="problem" role="alert">
      <Mark right={false} />
      <p className="message">{message}</p>
      {onRetry && (
        <button type="button" className="secondary" onClick={onRetry}>
          {retry}
        </button>
      )}
    </div>
  );
}
