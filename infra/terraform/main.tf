locals {
  name = "assetfolio-${var.environment}"
}

module "network" {
  source = "./modules/network"

  name                    = local.name
  vpc_cidr                = var.vpc_cidr
  availability_zone_count = var.availability_zone_count
}

module "auth" {
  source = "./modules/cognito"

  name                 = local.name
  callback_urls        = ["https://${var.domain_name}/login", "http://localhost:3000/login"]
  logout_urls          = ["https://${var.domain_name}/login", "http://localhost:3000/login"]
  google_client_id     = var.google_client_id
  google_client_secret = var.google_client_secret
}

module "app_host" {
  source = "./modules/app-host"

  name              = local.name
  vpc_id            = module.network.vpc_id
  subnet_id         = module.network.public_subnet_ids[0]
  instance_type     = var.app_instance_type
  root_volume_gb    = var.app_root_volume_gb
  ssh_allowed_cidrs = var.ssh_allowed_cidrs
  db_secret_arn     = module.database.master_user_secret_arn
}

module "database" {
  source = "./modules/database"

  name                       = local.name
  vpc_id                     = module.network.vpc_id
  subnet_ids                 = module.network.private_subnet_ids
  allowed_security_group_ids = [module.app_host.security_group_id]
  instance_class             = var.db_instance_class
  allocated_storage_gb       = var.db_allocated_storage_gb
  db_name                    = var.db_name
  username                   = var.db_username
  multi_az                   = var.db_multi_az
  deletion_protection        = var.db_deletion_protection
}

module "monitoring" {
  source = "./modules/monitoring"

  name            = local.name
  alarm_email     = var.alarm_email
  ec2_instance_id = module.app_host.instance_id
  db_instance_id  = module.database.instance_id
}
