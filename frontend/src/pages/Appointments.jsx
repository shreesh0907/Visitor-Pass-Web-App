import { useEffect, useState } from "react";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";

const Appointments = () => {
  const { user } = useAuth();
  const [visitors, setVisitors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [form, setForm] = useState({
    visitor: "",
    visitDate: "",
    purpose: "",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    Promise.all([
      API.get("/api/visitors"),
      API.get("/api/appointments"),
    ])
      .then(([visitorResponse, appointmentResponse]) => {
        if (!active) return;
        setVisitors(visitorResponse.data.data || []);
        setAppointments(appointmentResponse.data.data || []);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.error || "Failed to fetch appointment data");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleAppointmentDecision = async (appointmentId, status) => {
    setError("");
    try {
      const response = await API.put(`/api/appointments/${appointmentId}`, {
        data: { status },
      });
      setAppointments((current) =>
        current.map((appointment) =>
          appointment._id === appointmentId ? response.data.data : appointment
        )
      );
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Unable to update appointment status");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!user?._id) {
      setError("Please log in again before creating an appointment.");
      return;
    }

    try {
      const response = await API.post("/api/appointments", {
        visitor: form.visitor,
        visitDate: form.visitDate,
        purpose: form.purpose.trim(),
      });

      setAppointments((current) => [response.data.data, ...current]);
      setForm({ visitor: "", visitDate: "", purpose: "" });
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Failed to create appointment");
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-100 p-4 sm:p-8">
        <h1 className="mb-6 text-3xl font-bold">Appointments</h1>

        <form onSubmit={handleSubmit} className="mb-8 rounded-xl bg-white p-6 shadow-md">
          {error && <p className="mb-4 rounded bg-red-100 p-2 text-red-600" role="alert">{error}</p>}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <select
              name="visitor"
              value={form.visitor}
              onChange={handleChange}
              className="rounded border p-3"
              required
            >
              <option value="">Select Visitor</option>
              {visitors.map((visitor) => (
                <option key={visitor._id} value={visitor._id}>
                  {visitor.name} - {visitor.email}
                </option>
              ))}
            </select>

            <input
              type="datetime-local"
              name="visitDate"
              value={form.visitDate}
              onChange={handleChange}
              className="rounded border p-3"
              required
            />

            <input
              name="purpose"
              placeholder="Purpose"
              value={form.purpose}
              onChange={handleChange}
              className="rounded border p-3"
              maxLength={500}
              required
            />
          </div>

          <p className="mt-3 text-sm text-slate-600">
            New appointments are submitted as Pending for review.
          </p>
          <button type="submit" className="mt-4 rounded bg-blue-600 px-6 py-3 text-white">
            Create Appointment
          </button>
        </form>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {appointments.map((appointment) => (
            <article key={appointment._id} className="rounded-xl bg-white p-4 shadow">
              <h2 className="text-xl font-bold">
                {appointment.visitor?.name || "Unknown Visitor"}
              </h2>
              <p>Host: {appointment.host?.email || user?.email || "Unknown Host"}</p>
              <p>Purpose: {appointment.purpose}</p>
              <p>Status: {appointment.status}</p>
              {user?.role === "admin" && appointment.status === "pending" && (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleAppointmentDecision(appointment._id, "approved")}
                    className="rounded bg-green-600 px-3 py-2 text-white"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAppointmentDecision(appointment._id, "rejected")}
                    className="rounded bg-red-600 px-3 py-2 text-white"
                  >
                    Reject
                  </button>
                </div>
              )}
              <p>
                Visit Date:{" "}
                {appointment.visitDate
                  ? new Date(appointment.visitDate).toLocaleString()
                  : "N/A"}
              </p>
            </article>
          ))}
        </div>
      </main>
    </>
  );
};

export default Appointments;
