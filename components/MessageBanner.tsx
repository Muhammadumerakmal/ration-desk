type MessageBannerProps = {
  text: string;
  kind: "success" | "error";
};

export default function MessageBanner({ text, kind }: MessageBannerProps) {
  return (
    <p
      className={`message message--${kind}`}
      role={kind === "error" ? "alert" : "status"}
      aria-live={kind === "error" ? "assertive" : "polite"}
    >
      {text}
    </p>
  );
}
