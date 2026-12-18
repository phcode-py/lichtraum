export default function AtlasLoadFailure({onRetry}: {onRetry?: () => void}) {
 return (
  <div className="atlas-load-failure" role="alert">
   <span>Load failed</span>{onRetry && <button type="button" onClick={onRetry}>Try again</button>}
  </div>
 );
}
