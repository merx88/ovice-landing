/** 내려받기 자리: 앱이 아직 안 나와서 누를 수 없는 "곧 나와요"와 지원 운영체제. 첫 화면·마지막 장면·맨 아래에서 같이 쓴다. */
export function ComingSoon({ cta, platform, className = 'mt-7' }: { cta: string; platform: string; className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <button
        type="button"
        aria-disabled="true"
        className="inline-flex min-h-12 cursor-default items-center rounded-full bg-accent px-6 text-[16px] font-semibold text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {cta}
      </button>
      <span className="text-sm text-ink-soft">{platform}</span>
    </div>
  )
}
