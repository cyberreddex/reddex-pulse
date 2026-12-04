export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startInProcessScheduler } = await import(
      "@/lib/workflow/auto-scheduler"
    );
    startInProcessScheduler();
  }
}
