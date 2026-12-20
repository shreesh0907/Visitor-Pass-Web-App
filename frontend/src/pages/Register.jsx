import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await API.post("/api/auth/register", {
        name: name.trim(),
        email: email.trim(),
        password,
      });
      login(response.data);
      navigate("/dashboard");
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
        requestError.message ||
        "Registration failed"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-xl bg-white p-8 shadow-md"
      >
        <h1 className="mb-6 text-center text-2xl font-bold">Register</h1>

        <p className="mb-4 rounded bg-blue-50 p-3 text-sm text-blue-800">
          New accounts receive the Employee role. Administrators provision Security and Admin access.
        </p>

        {error && (
          <p className="mb-4 rounded bg-red-100 p-2 text-red-600" role="alert">
            {error}
          </p>
        )}

        <input
          type="text"
          placeholder="Name"
          aria-label="Name"
          autoComplete="name"
          required
          maxLength={120}
          className="mb-4 w-full rounded border p-3"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />

        <input
          type="email"
          placeholder="Email"
          aria-label="Email"
          autoComplete="email"
          required
          className="mb-4 w-full rounded border p-3"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          aria-label="Password"
          autoComplete="new-password"
          required
          minLength={8}
          className="mb-4 w-full rounded border p-3"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded bg-blue-600 p-3 font-semibold text-white disabled:opacity-60"
        >
          {isSubmitting ? "Creating account..." : "Register"}
        </button>

        <p className="mt-4 text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-blue-600">Login</Link>
        </p>
      </form>
    </div>
  );
};

export default Register;
