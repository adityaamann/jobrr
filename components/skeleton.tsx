export function Skeleton({ width, height = 16, style }: { width?: string | number; height?: number; style?: React.CSSProperties }) {
  return (
    <div
      className="skeleton"
      style={{ width: width ?? '100%', height, flexShrink: 0, ...style }}
    />
  )
}

export function JobCardSkeleton() {
  return (
    <div className="card job-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Skeleton height={13} width="45%" />
      <Skeleton height={15} />
      <Skeleton height={13} width="60%" />
      <div style={{ display: 'flex', gap: 6 }}>
        <Skeleton height={22} width={64} />
        <Skeleton height={22} width={52} />
        <Skeleton height={22} width={72} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
        <Skeleton height={13} width={80} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Skeleton height={32} width={70} />
          <Skeleton height={32} width={60} />
        </div>
      </div>
    </div>
  )
}
