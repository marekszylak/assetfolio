output "app_public_ip" {
  description = "Elastic IP of the app host – point the DNS A record (Cloudflare) here."
  value       = module.app_host.public_ip
}

output "app_instance_id" {
  description = "EC2 instance ID (use with `aws ssm start-session`)."
  value       = module.app_host.instance_id
}

output "db_endpoint" {
  description = "RDS endpoint (host:port) for DATABASE_URL."
  value       = module.database.endpoint
}

output "db_master_user_secret_arn" {
  description = "Secrets Manager ARN holding the generated RDS master password."
  value       = module.database.master_user_secret_arn
}

output "cognito_user_pool_id" {
  description = "AWS_COGNITO_USER_POOL_ID for API and client."
  value       = module.auth.user_pool_id
}

output "cognito_client_id" {
  description = "AWS_COGNITO_CLIENT_ID for API and client."
  value       = module.auth.client_id
}

output "cognito_domain" {
  description = "AWS_COGNITO_DOMAIN (Hosted UI) for Google sign-in."
  value       = module.auth.domain
}
