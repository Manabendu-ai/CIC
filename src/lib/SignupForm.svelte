<script>
  import { supabase } from "$lib/supabase";
  import { goto } from "$app/navigation";
  import { onMount } from "svelte";

  export let dashboardPath = "/studentsdashboard";
  export let role = "student";
  export let orgPlaceholder = "Full College Name";
  export let orgFieldKey = "college";
  export let checkSessionOnMount = false;

  const passwordRegex = /^(?![!@#$%^&*])(?=.*[!@#$%^&*])[A-Za-z0-9!@#$%^&*]{8}$/;
  const nameRegex = /^[A-Za-z. ]+$/;
  const phoneRegex = /^[0-9]{10}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  let Name = "";
  let phone = "";
  let orgValue = "";
  let Email = "";
  let password = "";
  let confirmPassword = "";

  let captchaInput = "";
  let captcha = generateCaptcha();

  let showNdaModal = false;
  let ndaAccepted = false;
  let ndaScrolledToEnd = false;
  let ndaCheckedInModal = false;

  let isSubmitting = false;
  let statusMessage = "";
  let statusType = "error"; // "error" | "success"

  function generateCaptcha() {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  function refreshCaptcha() {
    captcha = generateCaptcha();
    captchaInput = "";
  }

  function setStatus(type, message) {
    statusType = type;
    statusMessage = message;
  }

  onMount(() => {
    ndaAccepted = false;
    ndaCheckedInModal = false;
    ndaScrolledToEnd = false;

    if (checkSessionOnMount) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          goto(dashboardPath);
        }
      });
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        goto(dashboardPath);
      }
    });

    return () => subscription.unsubscribe();
  });

  async function handleSignup() {
    statusMessage = "";

    const trimmedName = Name.trim();
    const trimmedPhone = phone.trim();
    const trimmedOrg = orgValue.trim();
    const trimmedEmail = Email.trim();
    const trimmedCaptcha = captchaInput.trim();

    if (!nameRegex.test(trimmedName)) {
      setStatus("error", "Name should contain only letters, spaces, or dots.");
      return;
    }

    if (!phoneRegex.test(trimmedPhone)) {
      setStatus("error", "Phone number must be exactly 10 digits.");
      return;
    }

    if (!trimmedOrg) {
      setStatus("error", `Please enter your ${orgPlaceholder}.`);
      return;
    }

    if (!emailRegex.test(trimmedEmail)) {
      setStatus("error", "Please enter a valid email address.");
      return;
    }

    if (!passwordRegex.test(password)) {
      setStatus(
        "error",
        "Password must be exactly 8 characters, include at least one of !@#$%^&*, and cannot start with a special character."
      );
      return;
    }

    if (password !== confirmPassword) {
      setStatus("error", "Passwords do not match.");
      return;
    }

    if (trimmedCaptcha !== captcha) {
      setStatus("error", "Incorrect captcha. Please try again.");
      refreshCaptcha();
      return;
    }

    if (!ndaAccepted) {
      setStatus("error", "Please view and accept the Non-Disclosure Agreement before signing up.");
      return;
    }

    isSubmitting = true;
    try {
      const metadata = {
        name: trimmedName,
        phone: trimmedPhone,
        role,
        college: trimmedOrg,
        [orgFieldKey]: trimmedOrg
      };

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: metadata,
          emailRedirectTo: `${window.location.origin}${dashboardPath}`
        }
      });

      if (error) {
        console.error("Supabase signup error:", error);
        if (/failed to fetch|network/i.test(error.message)) {
          setStatus(
            "error",
            "Could not reach the Supabase server. The project may be paused or blocked by your network."
          );
        } else {
          setStatus("error", `Sign-up failed: ${error.message}`);
        }
        return;
      }

      if (data?.session) {
        sessionStorage.setItem("userEmail", trimmedEmail);
        setStatus("success", "Signed up successfully! Redirecting...");
        goto(dashboardPath);
      } else {
        setStatus(
          "success",
          "Signed up successfully! Please check your email inbox (and spam folder) to confirm your account before logging in."
        );
      }
    } catch (err) {
      console.error("Unexpected signup error:", err);
      const msg = err instanceof Error ? err.message : String(err);
      if (/failed to fetch|network/i.test(msg)) {
        setStatus(
          "error",
          "Could not reach the Supabase server. The project may be paused or blocked by your network."
        );
      } else {
        setStatus("error", `Sign-up failed: ${msg}`);
      }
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
          redirectTo: `${window.location.origin}${dashboardPath}`
        }
      });

      if (error) {
        console.error("Error signing in:", error.message);
        setStatus("error", `Google sign-in failed: ${error.message}`);
      }
    } catch (err) {
      console.error("Unexpected Google sign-in error:", err);
      setStatus("error", "Could not reach Supabase for Google sign-in. The project may be paused or unreachable.");
    }
  }

  function redirectToRegister() {
    goto("/register");
  }

  function openNdaModal() {
    ndaCheckedInModal = ndaAccepted;
    showNdaModal = true;
  }

  function handleNdaScroll(event) {
    const element = event.currentTarget;
    if (!ndaScrolledToEnd) {
      const atBottom = element.scrollTop + element.clientHeight >= element.scrollHeight - 10;
      if (atBottom) {
        ndaScrolledToEnd = true;
      }
    }
  }

  function acceptNda() {
    if (!ndaScrolledToEnd) {
      setStatus("error", "Please scroll to the bottom of the NDA before accepting.");
      return;
    }
    if (!ndaCheckedInModal) {
      setStatus("error", "Please check the agreement box to confirm the NDA.");
      return;
    }
    ndaAccepted = true;
    showNdaModal = false;
    if (statusType === "error" && statusMessage.toLowerCase().includes("nda")) {
      statusMessage = "";
    }
  }

  function closeModal() {
    showNdaModal = false;
  }
</script>

<svelte:head>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap" rel="stylesheet" />
</svelte:head>

<main>
  <div class="glass">
    <h1>Register/Sign Up</h1>

    <form on:submit|preventDefault={handleSignup} novalidate>
      <input type="text" bind:value={Name} placeholder="Name" autocomplete="name" />
      <input type="tel" bind:value={phone} placeholder="Phone (10 digits)" autocomplete="tel" />
      <input type="text" bind:value={orgValue} placeholder={orgPlaceholder} />
      <input type="email" bind:value={Email} placeholder="Email Address" autocomplete="email" />

      <input type="password" bind:value={password} placeholder="Password" autocomplete="new-password" />

      <p class="password-hint">
        *Must be exactly 8 characters<br />
        *Must include one of: ! @ # $ % ^ &amp; *<br />
        *Must not start with a special character
      </p>

      {#if password && !passwordRegex.test(password)}
        <p class="inline-error">Invalid password format.</p>
      {/if}

      <input
        type="password"
        bind:value={confirmPassword}
        placeholder="Confirm Password"
        autocomplete="new-password"
      />

      {#if confirmPassword && password !== confirmPassword}
        <p class="inline-error">Passwords do not match.</p>
      {/if}

      <div class="captcha-row">
        <div class="captcha">{captcha}</div>
        <button type="button" class="refresh-btn" on:click={refreshCaptcha} aria-label="Refresh captcha">↻</button>
      </div>
      <input type="text" bind:value={captchaInput} placeholder="Enter Captcha" />

      {#if ndaAccepted}
        <div class="nda-section accepted">
          <div class="nda-text">✅ NDA accepted</div>
          <button type="button" class="view-btn" on:click={openNdaModal}>View</button>
        </div>
      {:else}
        <div class="nda-section">
          <div class="nda-text">I have read and agree to the non-disclosure document</div>
          <button type="button" class="view-btn" on:click={openNdaModal}>View &amp; Agree</button>
        </div>
      {/if}

      {#if statusMessage}
        <div class="status-banner {statusType}" role="alert">
          {statusMessage}
        </div>
      {/if}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Signing Up..." : "Sign Up"}
      </button>
    </form>

    <div class="divider">or</div>
    <button type="button" class="google-btn" on:click={signInWithGoogle} disabled={isSubmitting}>
      Sign in with Google
    </button>

    <button type="button" class="link-btn" on:click={redirectToRegister}>
      Already have an account? Click here to login
    </button>
  </div>

  {#if showNdaModal}
    <div class="nda-modal" role="dialog" aria-modal="true" aria-labelledby="nda-title">
      <div class="nda-content-wrapper">
        <button type="button" class="close-btn" on:click={closeModal} aria-label="Close NDA">✕</button>
        <div class="nda-content" on:scroll={handleNdaScroll}>
          <h2 id="nda-title">Non-Disclosure Agreement</h2>
          <p>
            GENERAL PRELIMINARY NDA AT IDEA-PROPOSAL SUBMISSION STAGE.<br /><br />
            1. General Submission Stage NDA:
            Non-Disclosure Agreement (NDA) between Idea Proposer (Problem &amp;/or Design) (includes Student(s) / Faculty / MSMEs / Non-MSMEs / Start-Ups / Individuals / Others, etc.) AND Cambridge Institute of Technology.<br /><br />
            2. Purpose:
            The Idea-Proposer intends to share certain confidential and proprietary information related to a business idea or concept ("Confidential Information") with the Cambridge Institute of Technology, Bangalore for the purpose of considering to develop a possible solution which may also include a new product development (NPD) through intense discussion, frequent evaluation and potential collaboration amongst all stake holders.<br /><br />
            3. Confidential Information:
            Confidential Information includes, but is not limited to, technical data, plans, inventions, business strategies, and any other information disclosed in oral, written, or electronic form that is mutually identified as confidential at the time of disclosure.<br /><br />
            4. Obligations of the Cambridge Institute of Technology, Bangalore:
            The Cambridge Institute of Technology, Bangalore agrees to:<br />
            a. Maintain the confidentiality of the Confidential Information;<br />
            b. Not disclose it to any third party without written consent of the Idea-Proposer;<br />
            c. Use the Confidential Information solely for the purpose stated above.<br /><br />
            5. Exclusions:
            Confidential Information does not include information that:<br />
            a. Was already known to the Cambridge Institute of Technology, Bangalore at the time of disclosure;<br />
            b. Becomes publicly available through no fault of the Cambridge Institute of Technology, Bangalore;<br />
            c. Is disclosed to the Cambridge Institute of Technology, Bangalore by a Third party legally entitled to do so.<br /><br />
            6. Term of this NDA:
            This preliminary NDA shall remain in effect for a period of two (2) years from the date of submission of idea/problem (on-line/off-line) as Confidential Information.<br /><br />
            7. No License or Obligation:
            This Agreement does not grant any license or rights to the Cambridge Institute of Technology, Bangalore under any patent, copyright, or other intellectual property. It also does not obligate either party to enter into any further agreement or business relationship.<br /><br />
            8. Governing Laws:
            This Agreement shall be governed by and construed in accordance with the relevant laws of the Karnataka State and Union of India.<br /><br />
            9. Status of Agreement:
            By accepting the 'NDA' it means that idea-proposer has accepted the aforesaid terms and agreed to this NDA by signing the same.
          </p>

          {#if ndaScrolledToEnd || ndaAccepted}
            <div class="center-sign-box">
              <label class="nda-checkbox-label">
                <input type="checkbox" bind:checked={ndaCheckedInModal} />
                I agree to the terms of the NDA
              </label>
              <button
                type="button"
                on:click={acceptNda}
                class="submit-btn"
                disabled={!ndaCheckedInModal}
              >
                Confirm
              </button>
            </div>
          {:else}
            <p class="scroll-hint">Scroll to the bottom to enable NDA confirmation.</p>
          {/if}
        </div>
      </div>
    </div>
  {/if}
</main>

<style>
  * {
    font-family: "Poppins", sans-serif;
  }

  main {
    background: white;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px 10px;
    position: relative;
  }

  .glass {
    background: rgba(255, 255, 255, 0.85);
    backdrop-filter: blur(15px);
    border-radius: 1rem;
    padding: 1.5rem;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
    text-align: center;
    animation: fadeInUp 0.6s ease;
    max-width: 340px;
    width: 100%;
    z-index: 1;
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
    font-size: 1.1rem;
    color: #003366;
    font-weight: 600;
    margin-bottom: 0.75rem;
  }

  input:not([type="checkbox"]),
  button {
    width: 100%;
    max-width: 280px;
    padding: 8px 10px;
    margin: 5px 0;
    border-radius: 6px;
    font-size: 0.8rem;
    box-sizing: border-box;
  }

  input:not([type="checkbox"]) {
    border: 1px solid #ccc;
    background: #fdfdfd;
    color: #222;
    transition: all 0.2s ease;
  }

  input:not([type="checkbox"]):focus {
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

  .password-hint {
    width: 100%;
    max-width: 280px;
    font-size: 0.7rem;
    color: #555;
    text-align: left;
    margin: 2px 0 4px;
    line-height: 1.4;
  }

  .inline-error {
    width: 100%;
    max-width: 280px;
    font-size: 0.72rem;
    color: #b91c1c;
    text-align: left;
    margin: 0 0 4px;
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

  .nda-section {
    width: 100%;
    max-width: 280px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    background-color: #f2f6ff;
    border: 1px solid #bcd0f5;
    padding: 6px 10px;
    border-radius: 6px;
    margin: 6px 0;
    box-sizing: border-box;
  }

  .nda-section.accepted {
    background-color: #ecfdf5;
    border-color: #a7f3d0;
  }

  .nda-text {
    font-size: 0.68rem;
    color: #003366;
    text-align: left;
  }

  .view-btn {
    width: auto;
    max-width: none;
    background-color: #005fa3;
    color: white;
    font-size: 0.65rem;
    padding: 5px 10px;
    margin: 0;
    white-space: nowrap;
  }

  .nda-modal {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.6);
    z-index: 1000;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 16px;
  }

  .nda-content-wrapper {
    width: 100%;
    max-width: 640px;
    max-height: 85vh;
    background: #fff;
    border-radius: 12px;
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .nda-content {
    overflow-y: auto;
    padding: 20px 20px 24px;
    flex-grow: 1;
    max-height: 75vh;
  }

  .nda-content h2 {
    margin-top: 0;
    padding-right: 32px;
    font-size: 1.15rem;
    color: #003366;
  }

  .nda-content p {
    font-size: 0.78rem;
    color: #222;
    line-height: 1.6;
  }

  .close-btn {
    position: absolute;
    top: 10px;
    right: 12px;
    width: auto;
    max-width: none;
    padding: 4px 10px;
    margin: 0;
    font-size: 1.1rem;
    background: transparent;
    color: #003366;
    z-index: 2;
  }

  .close-btn:hover:not(:disabled) {
    background: #eef4fb;
  }

  .center-sign-box {
    margin-top: 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }

  .nda-checkbox-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 500;
    font-size: 0.85rem;
    color: #111;
    cursor: pointer;
  }

  .submit-btn {
    width: auto;
    max-width: none;
    font-size: 0.8rem;
    padding: 7px 18px;
    border-radius: 6px;
  }

  .scroll-hint {
    text-align: center;
    color: #666;
    font-size: 0.75rem;
    margin-top: 12px;
    font-style: italic;
  }

  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(40px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
</style>
