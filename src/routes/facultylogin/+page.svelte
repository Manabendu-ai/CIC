<script>
  import SignupForm from "$lib/SignupForm.svelte";
</script>

<SignupForm
  dashboardPath="/facultydashboard"
  role="faculty"
  orgPlaceholder="Full College Name"
  orgFieldKey="college"
  checkSessionOnMount={true}
/>
