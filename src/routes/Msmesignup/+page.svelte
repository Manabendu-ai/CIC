<script>
  import SignupForm from "$lib/SignupForm.svelte";
</script>

<SignupForm
  dashboardPath="/industrysdashboard"
  role="industry_msme"
  orgPlaceholder="MSME Number"
  orgFieldKey="msme_number"
  checkSessionOnMount={true}
/>
