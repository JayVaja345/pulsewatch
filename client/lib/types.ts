
export type MonitorStatus = "UP" | "DOWN" | "PENDING";

export interface Monitor {
    id: string;
    name: string;
    url: string;
    status: MonitorStatus;
    isActive: boolean;
    lastFencingToken: string;
    checkIntervalSeconds: number;
    createdAt: string;
    updatedAt: string;
}

export interface MonitorCheck {
    id: string;
    monitorId: string;
    isUp: boolean;
    statusCode: number | null;
    responseTimeMs: number | null;
    error: string | null;
    checkedAt: string;
}

export interface ApiResponse<T> {
    success: boolean;
    data: T;
}

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: PaginationMeta;
}

export interface MonitorStats {
    period: "24h" | "7d" | "30d";
    uptimePercentage: number | null;
    totalChecks: number;
    successfulChecks: number;
    failedChecks: number;
    averageResponseTimeMs: number | null;
}