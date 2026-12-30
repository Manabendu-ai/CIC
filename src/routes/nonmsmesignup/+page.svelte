<script>
  import SignupForm from "$lib/SignupForm.svelte";
</script>

<SignupForm
  dashboardPath="/industrysdashboard"
  role="industry_non_msme"
  orgPlaceholder="GST Number"
  orgFieldKey="gst_number"
  checkSessionOnMount={true}
/>
