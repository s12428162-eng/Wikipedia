export default function StatCard({ icon: Icon, title, value, detail, accent }) {
  return (
    <div className={"stat " + accent}>
      <div className="stat-icon">
        <Icon size={32} />
      </div>
      <div className="min-w-0">
        <div className="stat-title">{title}</div>
        <strong className="stat-value">{value}</strong>
        <div className="stat-detail">{detail}</div>
      </div>
    </div>
  );
}
