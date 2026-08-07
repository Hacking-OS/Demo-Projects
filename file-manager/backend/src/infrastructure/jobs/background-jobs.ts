/**
 * Phase 4 placeholder — BullMQ job definitions for:
 * - Recycle bin cleanup
 * - Thumbnail/preview generation
 * - Virus scanning hook
 * - Audit log retention
 * - Backup scheduler
 */
export const backgroundJobs = {
  enabled: false,
  queue: "file-manager-jobs",
};

export async function enqueueJob(_name: string, _payload: unknown): Promise<void> {
  // Redis + BullMQ integration planned for Phase 4
}
