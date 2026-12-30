<script>
  import { supabase } from "$lib/supabase";
  import { goto } from "$app/navigation";

  let email = "";
  let password = "";
  let captchaInput = "";
  let captcha = generateCaptcha();
  let isSubmitting = false;
  let statusMessage = "";
  let statusType = "error";

  function generateCaptcha() {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  function refreshCaptcha() {
    captcha = generateCaptcha();
    captchaInput = "";
  }

  function getDashboardForRole(role) {
    if (role === "faculty") return "/facultydashboard";
    if (role === "industry_msme" || role === "industry_non_msme") return "/industrysdashboard";
    return "/studentsdashboard";
  }

  async function handleLogin() {
    statusMessage = "";
    const trimmedEmail = email.trim();
    const trimmedCaptcha = captchaInput.trim();

    if (!trimmedEmail || !password || !trimmedCaptcha) {
      statusType = "error";
      statusMessage = "Please fill in all fields.";
      return;
    }

    if (trimmedCaptcha !== captcha) {
      statusType = "error";
      statusMessage = "Invalid captcha. Please try again.";
      refreshCaptcha();
      return;
    }

    isSubmitting = true;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password
      });

      if (error) {
        statusType = "error";
        if (/failed to fetch|network/i.test(error.message)) {
          statusMessage =
            "Could not reach the Supabase server. The project may be paused or blocked by your network.";
        } else if (/email not confirmed/i.test(error.message)) {
          statusMessage = "Please confirm your email address from your inbox before logging in.";
        } else {
          statusMessage = error.message || "Invalid email or password.";
        }
        return;
      }

      const userEmail = data.user?.email || trimmedEmail;
      sessionStorage.setItem("userEmail", userEmail);
      const target = getDashboardForRole(data.user?.user_metadata?.role);
      statusType = "success";
      statusMessage = "Login successful! Redirecting...";
      goto(target);
    } catch (err) {
      console.error("Login error:", err);
      statusType = "error";
      statusMessage =
        "Could not reach the Supabase server. The project may be paused or blocked by your network.";
    } finally {
      isSubmitting = false;
    }
  }

  async function signInWithGoogle() {
    statusMessage = "";
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/studentsdashboard`
        }
      });

      if (error) {
        console.error("Google sign-in error:", error.message);
        statusType = "error";
        statusMessage = `Google sign-in failed: ${error.message}`;
      }
    } catch (err) {
      console.error("Unexpected Google sign-in error:", err);
      statusType = "error";
      statusMessage =
        "Could not reach Supabase for Google sign-in. The project may be paused or unreachable.";
    }
  }

  function redirectToSignupOptions() {
    goto("/login");
  }
</script>

<svelte:head>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap" rel="stylesheet" />
</svelte:head>

<main>
  <div class="glass">
    <h1>Login</h1>

    <form on:submit|preventDefault={handleLogin} novalidate>
      <input type="email" bind:value={email} placeholder="Email Address" autocomplete="email" />
      <input type="password" bind:value={password} placeholder="Password" autocomplete="current-password" />

      <div class="captcha-row">
        <div class="captcha">{captcha}</div>
        <button type="button" class="refresh-btn" on:click={refreshCaptcha} aria-label="Refresh captcha">↻</button>
      </div>
      <input type="text" bind:value={captchaInput} placeholder="Enter Captcha" />

      {#if statusMessage}
        <div class="status-banner {statusType}" role="alert">
          {statusMessage}
        </div>
      {/if}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Logging in..." : "Login"}
      </button>
    </form>

    <div class="divider">or</div>
    <button type="button" class="google-btn" on:click={signInWithGoogle} disabled={isSubmitting}>
      Continue with Google
    </button>

    <button type="button" class="link-btn" on:click={redirectToSignupOptions}>
      Don't have an account? Register here
    </button>
  </div>
</main>

<style>
  * {
    font-family: "Poppins", sans-serif;
  }

  main {
    background: linear-gradient(to bottom right, #e6f0ff, #f0f9ff);
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px 10px;
  }

  .glass {
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(15px);
    border-radius: 1rem;
    padding: 2rem 1.5rem;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
    text-align: center;
    max-width: 340px;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  form {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  h1 {
    font-size: 1.25rem;
    color: #003366;
    font-weight: 600;
    margin-bottom: 1rem;
  }

  input,
  button {
    width: 100%;
    max-width: 280px;
    padding: 8px 10px;
    margin: 5px 0;
    border-radius: 6px;
    font-size: 0.8rem;
    box-sizing: border-box;
  }

  input {
    border: 1px solid #ccc;
    background: #fdfdfd;
    color: #222;
  }

  input:focus {
    outline: none;
    border-color: #005fa3;
    box-shadow: 0 0 5px rgba(0, 95, 163, 0.3);
  }

  button {
    background-color: #003366;
    color: white;
    border: none;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.3s ease;
  }

  button:hover:not(:disabled) {
    background-color: #005fa3;
  }

  button:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  .captcha-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 4px;
  }

  .captcha {
    font-weight: bold;
    letter-spacing: 3px;
    color: #003366;
    font-size: 0.9rem;
    background: #eef4fb;
    padding: 5px 12px;
    border-radius: 6px;
  }

  .refresh-btn {
    width: auto;
    max-width: none;
    padding: 4px 10px;
    margin: 0;
    font-size: 0.9rem;
    background: #e2e8f0;
    color: #003366;
  }

  .refresh-btn:hover:not(:disabled) {
    background: #cbd5e1;
  }

  .status-banner {
    width: 100%;
    max-width: 280px;
    padding: 8px 10px;
    margin: 6px 0;
    border-radius: 6px;
    font-size: 0.74rem;
    line-height: 1.4;
    text-align: left;
    box-sizing: border-box;
  }

  .status-banner.error {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #991b1b;
  }

  .status-banner.success {
    background: #ecfdf5;
    border: 1px solid #a7f3d0;
    color: #065f46;
  }

  .google-btn {
    background-color: #4285f4;
    color: white;
  }

  .google-btn:hover:not(:disabled) {
    background-color: #357ae8;
  }

  .divider {
    margin: 6px 0;
    color: #666;
    font-size: 0.75rem;
  }

  .link-btn {
    background: transparent;
    color: #003366;
    font-size: 0.75rem;
    font-weight: 500;
    text-decoration: underline;
    padding: 4px;
    margin-top: 6px;
  }

  .link-btn:hover:not(:disabled) {
    background: transparent;
    color: #005fa3;
  }
</style>
