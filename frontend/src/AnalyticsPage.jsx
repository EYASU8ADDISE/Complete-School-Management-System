import React, { useEffect, useState } from "react";
import axios from "axios";

function AnalyticsPage() {
    const [statistics, setStatistics] = useState({
        total_students: 0,
        promoted: 0,
        repeated: 0,
        conditional: 0,
        average_score: 0,
    });

    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const fetchAnalytics = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await axios.get(
  `${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/v1/group3/analytics`
);
            if (response.data.success) {
                setStatistics(response.data.statistics);
                setStudents(response.data.students);
            }
        } catch (err) {
            console.error("Analytics error:", err);
            setError(
                "Unable to load academic analytics. Please check the backend connection."
            );
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div style={styles.message}>Loading analytics...</div>;
    }

    if (error) {
        return (
            <div style={styles.message}>
                <p>{error}</p>
                <button onClick={fetchAnalytics}>Try Again</button>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <h1>Academic Promotion Analytics</h1>

            <p style={styles.subtitle}>
                Student performance and promotion statistics
            </p>

            <div style={styles.cards}>
                <StatCard
                    title="Total Students"
                    value={statistics.total_students}
                    color="#2563eb"
                />

                <StatCard
                    title="Promoted"
                    value={statistics.promoted}
                    color="#16a34a"
                />

                <StatCard
                    title="Repeated"
                    value={statistics.repeated}
                    color="#dc2626"
                />

                <StatCard
                    title="Conditional"
                    value={statistics.conditional}
                    color="#d97706"
                />

                <StatCard
                    title="Average Score"
                    value={statistics.average_score}
                    color="#7c3aed"
                />
            </div>

            <h2 style={styles.heading}>Student Performance Details</h2>

            <div style={styles.tableContainer}>
                <table style={styles.table}>
                    <thead>
                        <tr>
                            <th>Admission No.</th>
                            <th>Student Name</th>
                            <th>Section</th>
                            <th>Total Score</th>
                            <th>Average</th>
                            <th>Rank</th>
                            <th>Promotion Decision</th>
                            <th>Remarks</th>
                        </tr>
                    </thead>

                    <tbody>
                        {students.length > 0 ? (
                            students.map((student) => (
                                <tr key={student.id}>
                                    <td>{student.admission_no}</td>
                                    <td>{student.full_name}</td>
                                    <td>{student.section_name}</td>
                                    <td>{student.total_score}</td>
                                    <td>{student.average}</td>
                                    <td>{student.rank}</td>
                                    <td>
                                        <span style={{
                                            ...styles.badge,
                                            backgroundColor:
                                                student.promotion_decision === "promoted"
                                                    ? "#dcfce7"
                                                    : student.promotion_decision === "repeated"
                                                    ? "#fee2e2"
                                                    : "#fef3c7"
                                        }}>
                                            {student.promotion_decision}
                                        </span>
                                    </td>
                                    <td>{student.remarks || "-"}</td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="8" style={styles.empty}>
                                    No student analytics available.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <button style={styles.refreshButton} onClick={fetchAnalytics}>
                Refresh Analytics
            </button>
        </div>
    );
}

function StatCard({ title, value, color }) {
    return (
        <div style={{
            ...styles.card,
            borderTop: `4px solid ${color}`
        }}>
            <h3>{title}</h3>
            <p style={{ ...styles.value, color }}>{value}</p>
        </div>
    );
}

const styles = {
    container: {
        padding: "25px",
        fontFamily: "Arial, sans-serif",
        backgroundColor: "#f8fafc",
        minHeight: "100vh",
    },
    subtitle: {
        color: "#64748b",
        marginBottom: "25px",
    },
    cards: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
        gap: "18px",
        marginBottom: "35px",
    },
    card: {
        backgroundColor: "#ffffff",
        padding: "20px",
        borderRadius: "8px",
        boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
    },
    value: {
        fontSize: "30px",
        fontWeight: "bold",
        marginBottom: "0",
    },
    heading: {
        marginBottom: "18px",
    },
    tableContainer: {
        overflowX: "auto",
        backgroundColor: "#ffffff",
        borderRadius: "8px",
    },
    table: {
        width: "100%",
        borderCollapse: "collapse",
        minWidth: "900px",
    },
    badge: {
        padding: "5px 9px",
        borderRadius: "5px",
        fontWeight: "bold",
    },
    empty: {
        textAlign: "center",
        padding: "25px",
    },
    message: {
        padding: "30px",
        textAlign: "center",
    },
    refreshButton: {
        marginTop: "20px",
        padding: "10px 18px",
        backgroundColor: "#2563eb",
        color: "white",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
    },
};

export default AnalyticsPage;