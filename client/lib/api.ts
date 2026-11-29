import type { MonitorCheck, MonitorStats } from "@/lib/types";
import type { ApiResponse, Monitor, PaginatedResponse } from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function apiRequest<T>(endpoint: string): Promise<T> {
    if (!API_URL) {
        throw new Error("API URL is not configured.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }

    const result: ApiResponse<T> = await response.json();

    if (!result.success) {
        throw new Error("The API request was unsuccessful.");
    }

    return result.data;
}


export async function getMonitors(): Promise<Monitor[]> {
    if (!API_URL) {
        throw new Error("API URL is not configured.");
    }

    const limit = 100;
    let page = 1;
    let allMonitors: Monitor[] = [];
    let totalPages = 1;

    do {
        const response = await fetch(
            `${API_URL}/monitors?page=${page}&limit=${limit}`,
            {
                cache: "no-store",
            }
        );

        if (!response.ok) {
            throw new Error(`API request failed: ${response.status}`);
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(
                result.message || "Failed to fetch monitors."
            );
        }

        allMonitors = [...allMonitors, ...result.data];
        totalPages = result.pagination.totalPages;
        page++;
    } while (page <= totalPages);

    return allMonitors;
}


export async function getMonitorChecks(
    monitorId: string
): Promise<MonitorCheck[]> {
    return apiRequest<MonitorCheck[]>(
        `/monitors/${encodeURIComponent(monitorId)}/checks`
    );
}

export async function createMonitor(data: {
    name: string;
    url: string;
    checkIntervalSeconds: number;
}): Promise<Monitor> {
    if (!API_URL) {
        throw new Error("API URL is not configured.");
    }

    const response = await fetch(`${API_URL}/monitors`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to create monitor.");
    }

    return result.data;
}


export async function getMonitor(monitorId: string): Promise<Monitor> {
    return apiRequest<Monitor>(
        `/monitors/${encodeURIComponent(monitorId)}`
    );
}

async function monitorAction(endpoint: string): Promise<Monitor | null> {
    if (!API_URL) {
        throw new Error("API URL is not configured.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "PATCH",
        cache: "no-store",
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.message || "Monitor action failed.");
    }

    // Backend currently returns only { message }, so data may be undefined.
    return (result.data as Monitor) ?? null;
}

export async function pauseMonitor(id: string): Promise<Monitor | null> {
    return monitorAction(`/monitors/${encodeURIComponent(id)}/pause`);
}

export async function resumeMonitor(id: string): Promise<Monitor | null> {
    return monitorAction(`/monitors/${encodeURIComponent(id)}/resume`);
}

export async function deleteMonitor(id: string): Promise<void> {
    if (!API_URL) {
        throw new Error("API URL is not configured.");
    }

    const response = await fetch(
        `${API_URL}/monitors/${encodeURIComponent(id)}`,
        { method: "DELETE" }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to delete monitor.");
    }
}

export async function updateMonitor(
    id: string,
    data: {
        name?: string;
        url?: string;
        checkIntervalSeconds?: number;
    }
) {
    const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/monitors/${id}`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Failed to update monitor.");
    }

    return result;
}

export async function getMonitorChecksPage(
    monitorId: string,
    page: number = 1,
    limit: number = 10
): Promise<PaginatedResponse<MonitorCheck>> {
    if (!API_URL) {
        throw new Error("API URL is not configured.");
    }

    const response = await fetch(
        `${API_URL}/monitors/${encodeURIComponent(monitorId)}/checks?page=${page}&limit=${limit}`,
        { cache: "no-store" }
    );

    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }

    const result = await response.json();

    if (!result.success) {
        throw new Error(result.message || "Failed to fetch monitor checks.");
    }

    return {
        data: result.data,
        pagination: result.pagination,
    };
}

export async function getMonitorStats(
    monitorId: string
): Promise<MonitorStats[]> {
    const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/monitors/${monitorId}/stats`,
        {
            cache: "no-store",
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Failed to fetch monitor statistics.");
    }

    return result.data;
}