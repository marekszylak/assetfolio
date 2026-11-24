variable "aws_region" {
  description = "AWS region for all resources."
  type        = string
  default     = "eu-central-1"
}

variable "environment" {
  description = "Deployment environment name (e.g. staging, production)."
  type        = string

  validation {
    condition     = contains(["staging", "production"], var.environment)
    error_message = "environment must be either \"staging\" or \"production\"."
  }
}

variable "domain_name" {
  description = "Public domain of the web client, used for Cognito callback URLs (e.g. assetfolio.site)."
  type        = string
}

# --- Network --------------------------------------------------------------

variable "vpc_cidr" {
  description = "CIDR block of the VPC."
  type        = string
  default     = "10.20.0.0/16"
}

variable "availability_zone_count" {
  description = "Number of AZs to spread subnets over (RDS subnet groups need at least 2)."
  type        = number
  default     = 2

  validation {
    condition     = var.availability_zone_count >= 2 && var.availability_zone_count <= 3
    error_message = "availability_zone_count must be 2 or 3."
  }
}

variable "ssh_allowed_cidrs" {
  description = "CIDRs allowed to SSH into the app host (CI runner / admin). Empty = SSH closed, use SSM Session Manager."
  type        = list(string)
  default     = []
}

# --- Compute --------------------------------------------------------------

variable "app_instance_type" {
  description = "EC2 instance type running the Docker Compose stack (API, client, Redis)."
  type        = string
  default     = "t3.small"
}

variable "app_root_volume_gb" {
  description = "Size of the app host root volume in GiB."
  type        = number
  default     = 20
}

# --- Database -------------------------------------------------------------

variable "db_instance_class" {
  description = "RDS instance class."
  type        = string
  default     = "db.t4g.micro"
}

variable "db_allocated_storage_gb" {
  description = "Initial RDS storage in GiB (autoscaling up to 5x)."
  type        = number
  default     = 20
}

variable "db_name" {
  description = "Name of the application database."
  type        = string
  default     = "assetfolio"
}

variable "db_username" {
  description = "Master username. The password is generated and stored in Secrets Manager by RDS."
  type        = string
  default     = "assetfolio_admin"
}

variable "db_multi_az" {
  description = "Run RDS in Multi-AZ mode (recommended for production)."
  type        = bool
  default     = false
}

variable "db_deletion_protection" {
  description = "Protect the database from accidental deletion."
  type        = bool
  default     = true
}

# --- Auth -----------------------------------------------------------------

variable "google_client_id" {
  description = "Google OAuth client ID for Cognito federation. Leave empty to disable Google sign-in."
  type        = string
  default     = ""
}

variable "google_client_secret" {
  description = "Google OAuth client secret (pass via TF_VAR_google_client_secret, never commit)."
  type        = string
  default     = ""
  sensitive   = true
}

# --- Monitoring -----------------------------------------------------------

variable "alarm_email" {
  description = "E-mail subscribed to CloudWatch alarm notifications. Empty = no subscription."
  type        = string
  default     = ""
}
