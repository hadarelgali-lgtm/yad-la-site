// Quick exit: leaves for a neutral site and replaces this page in the history,
// so the back button does not return here.
document.querySelectorAll('a[href="https://www.google.com"]').forEach(function (a) {
  a.addEventListener("click", function (e) { e.preventDefault(); window.location.replace("https://www.google.com"); });
});
