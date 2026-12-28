import * as React from "react";
import { cn } from "../../lib/utils";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
	return (
		<div className="shared-empty flex flex-col items-center justify-center py-12 text-center">
			<h2 className="text-lg font-medium text-primary-text">{title}</h2>
			{description && <p className="text-muted-text mt-2 max-w-xs">{description}</p>}
			{action && <div className="mt-6">{action}</div>}
		</div>
	);
}

export function ErrorState({ title, description, onRetry }: { title: string; description?: string; onRetry?: () => void }) {
	return (
		<div className="shared-empty flex flex-col items-center justify-center py-12 text-center">
			<h2 className="text-lg font-medium text-primary-text">{title}</h2>
			{description && <p className="text-muted-text mt-2 max-w-xs">{description}</p>}
			{onRetry && (
				<button onClick={onRetry} className="mt-6 bg-primary-text text-background px-4 py-2 rounded-md text-sm font-medium hover:opacity-90">
					Try again
				</button>
			)}
		</div>
	);
}

export function Loading() {
	return (
		<div className="shared-empty flex flex-col items-center justify-center py-12 text-center">
			<div className="h-8 w-8 rounded-full border-4 border-border border-t-primary-text animate-spin" />
			<p className="text-muted-text mt-4 text-sm">Loading...</p>
		</div>
	);
}

export function StatusBadge({ status }: { status: string }) {
	const variantMap: Record<string, string> = {
		pending: "bg-muted-surface text-muted-text",
		accepted: "bg-accent text-accent-text",
		declined: "bg-border text-primary-text",
		withdrawn: "bg-border text-muted-text",
		expired: "bg-border text-muted-text",
		draft: "bg-muted-surface text-muted-text",
		submitted: "bg-accent text-accent-text",
		registered: "bg-accent text-accent-text",
		cancelled: "bg-border text-muted-text",
		scheduled: "bg-accent text-accent-text",
		completed: "bg-accent text-accent-text",
	};
	return (
		<span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${variantMap[status] || variantMap.pending}`}>
			{status.replaceAll("_", " ")}
		</span>
	);
}
