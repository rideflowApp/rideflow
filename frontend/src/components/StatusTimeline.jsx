const stages=[['requested','Requested'],['accepted','Accepted'],['driver_arriving','Driver Arriving'],['passenger_picked_up','Picked Up'],['in_transit','In Transit'],['pending_passenger_confirmation','Awaiting Confirmation'],['completed','Completed']];
const passengerStages=stages.filter(([key])=>!['driver_arriving','passenger_picked_up'].includes(key));

export default function StatusTimeline({current='in_transit', audience='driver'}){
	const visibleStages=audience==='passenger' ? passengerStages : stages;
	const normalizedCurrent=['driver_arriving','passenger_picked_up'].includes(current) ? 'accepted' : current;
	const currentIndex=visibleStages.findIndex(([key])=>key===normalizedCurrent);
	return <div className="timeline">{visibleStages.map(([key,label],idx)=><div className={`timeline-step ${idx<=currentIndex?'done':''}`} key={key}><span>{idx<currentIndex?'✓':idx+1}</span><small>{label}</small></div>)}</div>;
}
