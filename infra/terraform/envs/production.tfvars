environment            = "production"
domain_name            = "assetfolio.site"
app_instance_type      = "t3.small"
db_instance_class      = "db.t4g.small"
db_multi_az            = true
db_deletion_protection = true
# CI runner (GitLab / GitHub) egress / admin IPs – keep this list short, prefer SSM Session Manager
ssh_allowed_cidrs = []
