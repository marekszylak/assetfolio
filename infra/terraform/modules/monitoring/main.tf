variable "name" {
  type = string
}

variable "alarm_email" {
  type = string
}

variable "ec2_instance_id" {
  type = string
}

variable "db_instance_id" {
  type = string
}

resource "aws_sns_topic" "alarms" {
  name              = "${var.name}-alarms"
  kms_master_key_id = "alias/aws/sns"
}

resource "aws_sns_topic_subscription" "email" {
  count = var.alarm_email == "" ? 0 : 1

  topic_arn = aws_sns_topic.alarms.arn
  protocol  = "email"
  endpoint  = var.alarm_email
}

locals {
  alarms = {
    ec2-status-check = {
      namespace   = "AWS/EC2"
      metric      = "StatusCheckFailed"
      statistic   = "Maximum"
      threshold   = 1
      comparison  = "GreaterThanOrEqualToThreshold"
      dimensions  = { InstanceId = var.ec2_instance_id }
      description = "App host failed an EC2 status check"
    }
    ec2-cpu-high = {
      namespace   = "AWS/EC2"
      metric      = "CPUUtilization"
      statistic   = "Average"
      threshold   = 80
      comparison  = "GreaterThanThreshold"
      dimensions  = { InstanceId = var.ec2_instance_id }
      description = "App host CPU above 80% for 10 minutes"
    }
    rds-cpu-high = {
      namespace   = "AWS/RDS"
      metric      = "CPUUtilization"
      statistic   = "Average"
      threshold   = 80
      comparison  = "GreaterThanThreshold"
      dimensions  = { DBInstanceIdentifier = var.db_instance_id }
      description = "RDS CPU above 80% for 10 minutes"
    }
    rds-storage-low = {
      namespace   = "AWS/RDS"
      metric      = "FreeStorageSpace"
      statistic   = "Minimum"
      threshold   = 2 * 1024 * 1024 * 1024 # 2 GiB
      comparison  = "LessThanThreshold"
      dimensions  = { DBInstanceIdentifier = var.db_instance_id }
      description = "RDS free storage below 2 GiB"
    }
  }
}

resource "aws_cloudwatch_metric_alarm" "this" {
  for_each = local.alarms

  alarm_name          = "${var.name}-${each.key}"
  alarm_description   = each.value.description
  namespace           = each.value.namespace
  metric_name         = each.value.metric
  statistic           = each.value.statistic
  threshold           = each.value.threshold
  comparison_operator = each.value.comparison
  dimensions          = each.value.dimensions
  period              = 300
  evaluation_periods  = 2
  treat_missing_data  = "missing"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]
}

output "alarm_topic_arn" {
  value = aws_sns_topic.alarms.arn
}
