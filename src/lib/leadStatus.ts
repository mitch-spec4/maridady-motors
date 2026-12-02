/** Pipeline statuses and their labels. Kept free of server code so the tracking page can use them in the browser. */
export const leadStatuses = ["new", "contacted", "quoted", "approved", "in_progress", "completed", "lost"] as const;
export type LeadStatus = (typeof leadStatuses)[number];

export const statusLabel: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  quoted: "Quote sent",
  approved: "Approved",
  in_progress: "In progress",
  completed: "Completed",
  lost: "Closed",
};
