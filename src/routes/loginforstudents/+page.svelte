<script>
  import SignupForm from "$lib/SignupForm.svelte";
</script>

<SignupForm
  dashboardPath="/studentsdashboard"
  role="student"
  orgPlaceholder="Full College Name"
  orgFieldKey="college"
  checkSessionOnMount={true}
/>
