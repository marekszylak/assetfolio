terraform {
  required_version = ">= 1.10.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # Remote state in S3 with native lock files (Terraform >= 1.10, no DynamoDB table needed).
  # Configure per environment: terraform init -backend-config=backend/<env>.s3.tfbackend
  backend "s3" {}
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "assetfolio"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}
