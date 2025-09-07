{pkgs}: {
  deps = [
    pkgs.run
    pkgs.remote-exec
    pkgs.postgresql
    pkgs.jq
  ];
}
