export default function MapPaperTapes() {
 return (
  <div className="walk-panel-tapes" aria-hidden="true">
   {[0, 1].map(index => <span key={index}><i className="tape-face"/><i className="tape-fold"/></span>)}
  </div>
 );
}
